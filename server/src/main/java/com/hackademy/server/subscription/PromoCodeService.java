package com.hackademy.server.subscription;

import com.hackademy.server.subscription.dto.PromoCodeCreateRequest;
import com.hackademy.server.subscription.dto.PromoCodeDto;
import com.hackademy.server.subscription.dto.PromoCodeUpdateRequest;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.sql.ResultSet;
import java.sql.SQLException;
import java.time.Clock;
import java.time.LocalDate;
import java.util.List;
import java.util.Locale;
import java.util.regex.Pattern;

@Service
@RequiredArgsConstructor
public class PromoCodeService {

    private static final Pattern CODE = Pattern.compile("[A-Z0-9_-]{3,32}");

    private final JdbcTemplate jdbc;
    private final SubscriptionService subscriptions;
    private final Clock clock;

    @Transactional
    public void redeem(long userId, String rawCode) {
        String code = normalize(rawCode);
        if (!CODE.matcher(code).matches()) throw unknownCode();
        Redeemed redeemed = jdbc.query("""
                UPDATE promo_codes SET used_count = used_count + 1
                WHERE code = ? AND active AND (expires_on IS NULL OR expires_on >= ?) AND (max_uses IS NULL OR used_count < max_uses)
                RETURNING id, days
                """, rs -> rs.next() ? new Redeemed(rs.getLong("id"), rs.getInt("days")) : null, code, today());
        if (redeemed == null) throw refusal(userId, code);
        int added = jdbc.update("INSERT INTO promo_code_redemptions (promo_code_id, user_id, days) VALUES (?, ?, ?) ON CONFLICT DO NOTHING",
                redeemed.id(), userId, redeemed.days());
        if (added == 0) throw alreadyUsed();
        subscriptions.extend(userId, redeemed.days());
    }

    @Transactional(readOnly = true)
    public List<PromoCodeDto> list() {
        return jdbc.query("SELECT * FROM promo_codes ORDER BY created_at DESC, id DESC", (rs, row) -> read(rs));
    }

    @Transactional
    public PromoCodeDto create(PromoCodeCreateRequest request) {
        return jdbc.query("""
                INSERT INTO promo_codes (code, days, max_uses, expires_on) VALUES (?, ?, ?, ?)
                ON CONFLICT (code) DO NOTHING RETURNING *
                """, rs -> {
            if (!rs.next()) throw new ResponseStatusException(HttpStatus.CONFLICT, "Taki kod już istnieje.");
            return read(rs);
        }, normalize(request.code()), request.days(), request.maxUses(), request.expiresOn());
    }

    @Transactional
    public PromoCodeDto update(long id, PromoCodeUpdateRequest request) {
        return change("UPDATE promo_codes SET days = ?, max_uses = ?, expires_on = ? WHERE id = ? RETURNING *",
                request.days(), request.maxUses(), request.expiresOn(), id);
    }

    @Transactional
    public PromoCodeDto setActive(long id, boolean active) {
        return change("UPDATE promo_codes SET active = ? WHERE id = ? RETURNING *", active, id);
    }

    @Transactional
    public void delete(long id) {
        if (jdbc.update("DELETE FROM promo_codes WHERE id = ? AND used_count = 0", id) > 0) return;
        if (exists("SELECT EXISTS (SELECT 1 FROM promo_codes WHERE id = ?)", id)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Ktoś już użył tego kodu. Wyłącz go zamiast usuwać.");
        }
        throw notFound();
    }

    private PromoCodeDto change(String sql, Object... values) {
        return jdbc.query(sql, rs -> {
            if (!rs.next()) throw notFound();
            return read(rs);
        }, values);
    }

    private ResponseStatusException refusal(long userId, String code) {
        PromoCodeDto promo = jdbc.query("SELECT * FROM promo_codes WHERE code = ?", rs -> rs.next() ? read(rs) : null, code);
        if (promo == null) return unknownCode();
        if (exists("SELECT EXISTS (SELECT 1 FROM promo_code_redemptions WHERE promo_code_id = ? AND user_id = ?)", promo.id(), userId)) return alreadyUsed();
        return new ResponseStatusException(HttpStatus.CONFLICT, switch (promo.status()) {
            case EXPIRED -> "Ten kod stracił już ważność.";
            case USED_UP -> "Limit użyć tego kodu został wyczerpany.";
            case DISABLED, ACTIVE -> "Ten kod jest nieaktywny.";
        });
    }

    private boolean exists(String sql, Object... values) {
        return Boolean.TRUE.equals(jdbc.queryForObject(sql, Boolean.class, values));
    }

    private PromoCodeDto read(ResultSet rs) throws SQLException {
        Integer maxUses = rs.getObject("max_uses", Integer.class);
        int usedCount = rs.getInt("used_count");
        LocalDate expiresOn = rs.getObject("expires_on", LocalDate.class);
        boolean active = rs.getBoolean("active");
        PromoCodeDto.Status status = !active ? PromoCodeDto.Status.DISABLED
                : expiresOn != null && expiresOn.isBefore(today()) ? PromoCodeDto.Status.EXPIRED
                : maxUses != null && usedCount >= maxUses ? PromoCodeDto.Status.USED_UP
                : PromoCodeDto.Status.ACTIVE;
        return new PromoCodeDto(rs.getLong("id"), rs.getString("code"), rs.getInt("days"), maxUses, usedCount, expiresOn, active, status,
                rs.getTimestamp("created_at").toLocalDateTime());
    }

    private LocalDate today() {
        return LocalDate.now(clock.withZone(SubscriptionAccess.DAY_ZONE));
    }

    private static String normalize(String code) {
        return code == null ? "" : code.strip().toUpperCase(Locale.ROOT);
    }

    private static ResponseStatusException unknownCode() {
        return new ResponseStatusException(HttpStatus.NOT_FOUND, "Nie ma takiego kodu. Sprawdź, czy nie ma w nim literówki.");
    }

    private static ResponseStatusException alreadyUsed() {
        return new ResponseStatusException(HttpStatus.CONFLICT, "Ten kod został już przez Ciebie wykorzystany.");
    }

    private static ResponseStatusException notFound() {
        return new ResponseStatusException(HttpStatus.NOT_FOUND, "Nie znaleziono kodu.");
    }

    private record Redeemed(long id, int days) {}
}
