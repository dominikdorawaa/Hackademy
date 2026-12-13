package com.hackademy.server.subscription.dto;

import java.time.LocalDate;
import java.time.LocalDateTime;

public record PromoCodeDto(long id, String code, int days, Integer maxUses, int usedCount, LocalDate expiresOn, boolean active,
                           Status status, LocalDateTime createdAt) {

    public enum Status { ACTIVE, DISABLED, EXPIRED, USED_UP }
}
