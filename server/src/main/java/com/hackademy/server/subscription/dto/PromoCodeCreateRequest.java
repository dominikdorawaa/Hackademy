package com.hackademy.server.subscription.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;

import java.time.LocalDate;

public record PromoCodeCreateRequest(
        @NotNull(message = "Podaj kod.")
        @Pattern(regexp = "\\s*[A-Za-z0-9_-]{3,32}\\s*", message = "Kod może mieć od 3 do 32 znaków: litery bez polskich znaków, cyfry, myślnik i podkreślenie.")
        String code,
        @NotNull(message = "Podaj liczbę dni.")
        @Min(value = 1, message = "Kod musi dawać od 1 do 365 dni Premium.")
        @Max(value = 365, message = "Kod musi dawać od 1 do 365 dni Premium.")
        Integer days,
        @Min(value = 1, message = "Limit użyć musi być większy od zera.")
        @Max(value = 1_000_000, message = "Limit użyć może mieć najwyżej 1 000 000.")
        Integer maxUses,
        LocalDate expiresOn
) {}
