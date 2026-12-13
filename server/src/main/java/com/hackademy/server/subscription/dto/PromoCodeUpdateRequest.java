package com.hackademy.server.subscription.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

import java.time.LocalDate;

public record PromoCodeUpdateRequest(
        @NotNull(message = "Podaj liczbę dni.")
        @Min(value = 1, message = "Kod musi dawać od 1 do 365 dni Premium.")
        @Max(value = 365, message = "Kod musi dawać od 1 do 365 dni Premium.")
        Integer days,
        @Min(value = 1, message = "Limit użyć musi być większy od zera.")
        Integer maxUses,
        LocalDate expiresOn,
        @NotNull(message = "Podaj, czy kod jest aktywny.")
        Boolean active
) {}
