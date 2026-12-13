package com.hackademy.server;

import com.hackademy.server.subscription.SubscriptionAccess;
import com.hackademy.server.user.Role;
import com.jayway.jsonpath.JsonPath;
import org.junit.jupiter.api.Test;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.web.servlet.ResultActions;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.UUID;
import java.util.concurrent.Callable;
import java.util.concurrent.Executors;

import static org.hamcrest.Matchers.hasItem;
import static org.hamcrest.Matchers.nullValue;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@TestPropertySource(properties = "application.shop.test-payments=false")
class PromoCodeIntegrationTest extends PostgresIntegrationTest {

    private static final String ADMIN_URL = "/api/admin/promo-codes";

    private static String uniqueCode() {
        return "T-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase();
    }

    private long create(Account admin, String code, int days, Integer maxUses, LocalDate expiresOn) throws Exception {
        var body = postJson(admin, ADMIN_URL, "{\"code\":\"%s\",\"days\":%d,\"maxUses\":%s,\"expiresOn\":%s}"
                .formatted(code, days, maxUses, expiresOn == null ? null : "\"" + expiresOn + "\""))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
        return ((Number) JsonPath.read(body, "$.id")).longValue();
    }

    private ResultActions redeem(Account account, String code) throws Exception {
        return postJson(account, "/api/subscription/promo-codes", "{\"code\":\"" + code + "\"}");
    }

    private ResultActions remove(Account account, long id) throws Exception {
        return mockMvc.perform(delete(ADMIN_URL + "/" + id).header("Authorization", "Bearer " + account.token()));
    }

    private LocalDateTime activeUntil(Account account) {
        return jdbcTemplate.queryForObject("SELECT active_until FROM subscriptions WHERE user_id = ?", LocalDateTime.class, account.id());
    }

    private int usedCount(String code) {
        return jdbcTemplate.queryForObject("SELECT used_count FROM promo_codes WHERE code = ?", Integer.class, code);
    }

    @Test
    void theFreeCodeGivesAMonthOfPremiumOncePerPlayerWithoutPayments() throws Exception {
        var player = account(Role.USER);
        int before = usedCount("FREE");

        redeem(player, " free ").andExpect(status().isOk())
                .andExpect(jsonPath("$.active").value(true))
                .andExpect(jsonPath("$.payments").value("off"))
                .andExpect(jsonPath("$.arena.remaining").value(nullValue()));
        getAs(player, "/api/user/me").andExpect(jsonPath("$.premium").value(true));
        LocalDateTime until = activeUntil(player);
        assertTrue(until.isAfter(LocalDateTime.now().plusDays(29)) && until.isBefore(LocalDateTime.now().plusDays(31)));
        assertEquals(0, jdbcTemplate.queryForObject("SELECT count(*) FROM wallet_transactions WHERE user_id = ?", Integer.class, player.id()));

        redeem(player, "FREE").andExpect(status().isConflict())
                .andExpect(jsonPath("$.message").value("Ten kod został już przez Ciebie wykorzystany."));
        assertEquals(until, activeUntil(player));
        assertEquals(before + 1, usedCount("FREE"));
    }

    @Test
    void aCodeExtendsARunningSubscription() throws Exception {
        var player = subscriber();
        LocalDateTime before = activeUntil(player);
        String code = uniqueCode();
        create(account(Role.ADMIN), code, 7, null, null);

        redeem(player, code).andExpect(status().isOk());

        assertEquals(before.plusDays(7), activeUntil(player));
    }

    @Test
    void refusesUnknownDisabledExpiredAndUsedUpCodes() throws Exception {
        var admin = account(Role.ADMIN);
        var first = account(Role.USER);
        var second = account(Role.USER);
        LocalDate today = LocalDate.now(SubscriptionAccess.DAY_ZONE);

        redeem(first, "NIE-MA-TAKIEGO").andExpect(status().isNotFound());
        redeem(first, "").andExpect(status().isNotFound());
        redeem(first, "FREE\\u0000").andExpect(status().isNotFound());
        postJson(first, "/api/subscription/promo-codes", "{}").andExpect(status().isNotFound());

        String expired = uniqueCode();
        create(admin, expired, 7, null, today.minusDays(1));
        redeem(first, expired).andExpect(status().isConflict()).andExpect(jsonPath("$.message").value("Ten kod stracił już ważność."));

        String lastDay = uniqueCode();
        create(admin, lastDay, 7, null, today);
        redeem(first, lastDay).andExpect(status().isOk());

        String single = uniqueCode();
        create(admin, single, 7, 1, null);
        redeem(first, single).andExpect(status().isOk());
        redeem(second, single).andExpect(status().isConflict()).andExpect(jsonPath("$.message").value("Limit użyć tego kodu został wyczerpany."));
        redeem(first, single).andExpect(status().isConflict()).andExpect(jsonPath("$.message").value("Ten kod został już przez Ciebie wykorzystany."));

        String disabled = uniqueCode();
        long id = create(admin, disabled, 7, null, null);
        putJson(admin, ADMIN_URL + "/" + id + "/active", "{\"active\":false}").andExpect(status().isOk()).andExpect(jsonPath("$.status").value("DISABLED"));
        putJson(admin, ADMIN_URL + "/" + id, "{\"days\":9}").andExpect(status().isOk())
                .andExpect(jsonPath("$.days").value(9)).andExpect(jsonPath("$.status").value("DISABLED"));
        redeem(second, disabled).andExpect(status().isConflict()).andExpect(jsonPath("$.message").value("Ten kod jest nieaktywny."));
        assertEquals(0, jdbcTemplate.queryForObject("SELECT count(*) FROM subscriptions WHERE user_id = ?", Integer.class, second.id()));
    }

    @Test
    void simultaneousRequestsCannotExceedTheUseLimit() throws Exception {
        String code = uniqueCode();
        create(account(Role.ADMIN), code, 7, 1, null);
        var players = java.util.stream.IntStream.range(0, 4).mapToObj(index -> account(Role.USER)).toList();
        var pool = Executors.newFixedThreadPool(players.size());
        try {
            var calls = players.stream().map(player -> (Callable<Integer>) () -> redeem(player, code).andReturn().getResponse().getStatus()).toList();
            int accepted = 0;
            for (var result : pool.invokeAll(calls)) if (result.get() == 200) accepted++;
            assertEquals(1, accepted);
        } finally {
            pool.shutdownNow();
        }
        assertEquals(1, usedCount(code));
    }

    @Test
    void adminsManageCodes() throws Exception {
        var admin = account(Role.ADMIN);
        String code = uniqueCode();
        long id = create(admin, code.toLowerCase(), 14, 5, LocalDate.of(2099, 1, 31));
        getAs(admin, ADMIN_URL).andExpect(status().isOk()).andExpect(jsonPath("$[*].code").value(hasItem(code)));
        postJson(admin, ADMIN_URL, "{\"code\":\"" + code + "\",\"days\":3}").andExpect(status().isConflict());

        putJson(admin, ADMIN_URL + "/" + id, "{\"days\":21,\"maxUses\":null,\"expiresOn\":\"2099-02-28\"}").andExpect(status().isOk())
                .andExpect(jsonPath("$.code").value(code)).andExpect(jsonPath("$.days").value(21))
                .andExpect(jsonPath("$.maxUses").value(nullValue())).andExpect(jsonPath("$.expiresOn").value("2099-02-28"))
                .andExpect(jsonPath("$.status").value("ACTIVE"));

        redeem(account(Role.USER), code).andExpect(status().isOk());
        remove(admin, id).andExpect(status().isConflict());

        long unused = create(admin, uniqueCode(), 3, null, null);
        remove(admin, unused).andExpect(status().isNoContent());
        remove(admin, unused).andExpect(status().isNotFound());
        putJson(admin, ADMIN_URL + "/" + unused, "{\"days\":3}").andExpect(status().isNotFound());
        putJson(admin, ADMIN_URL + "/" + unused + "/active", "{\"active\":true}").andExpect(status().isNotFound());
        putJson(admin, ADMIN_URL + "/" + id + "/active", "{}").andExpect(status().isBadRequest());
    }

    @Test
    void rejectsInvalidCodesAndNonAdmins() throws Exception {
        var admin = account(Role.ADMIN);
        for (String body : new String[]{"{\"days\":30}", "{\"code\":\"AB\",\"days\":30}", "{\"code\":\"ZNIŻKA\",\"days\":30}",
                "{\"code\":\"DNI\",\"days\":0}", "{\"code\":\"DNI\",\"days\":366}", "{\"code\":\"DNI\",\"days\":30,\"maxUses\":0}", "{\"code\":\"DNI\",\"days\":30,\"maxUses\":1000001}"}) {
            postJson(admin, ADMIN_URL, body).andExpect(status().isBadRequest());
        }
        for (Role role : new Role[]{Role.USER, Role.EXPERT}) {
            var account = account(role);
            getAs(account, ADMIN_URL).andExpect(status().isForbidden());
            postJson(account, ADMIN_URL, "{\"code\":\"MOJ-KOD\",\"days\":30}").andExpect(status().isForbidden());
            putJson(account, ADMIN_URL + "/1", "{\"days\":30}").andExpect(status().isForbidden());
            putJson(account, ADMIN_URL + "/1/active", "{\"active\":true}").andExpect(status().isForbidden());
            remove(account, 1).andExpect(status().isForbidden());
        }
    }
}
