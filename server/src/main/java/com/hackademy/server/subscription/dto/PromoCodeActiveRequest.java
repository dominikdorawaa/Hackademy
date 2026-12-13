package com.hackademy.server.subscription.dto;

import jakarta.validation.constraints.NotNull;

public record PromoCodeActiveRequest(@NotNull(message = "Podaj, czy kod jest aktywny.") Boolean active) {}
