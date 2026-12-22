package com.hackademy.server.subscription;

import com.hackademy.server.subscription.dto.PromoCodeActiveRequest;
import com.hackademy.server.subscription.dto.PromoCodeCreateRequest;
import com.hackademy.server.subscription.dto.PromoCodeDto;
import com.hackademy.server.subscription.dto.PromoCodeUpdateRequest;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/admin/promo-codes")
@RequiredArgsConstructor
@PreAuthorize("hasRole('ADMIN')")
public class PromoCodeAdminController {

    private final PromoCodeService promoCodes;

    @GetMapping
    public List<PromoCodeDto> list() {
        return promoCodes.list();
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public PromoCodeDto create(@Valid @RequestBody PromoCodeCreateRequest request) {
        return promoCodes.create(request);
    }

    @PutMapping("/{id}")
    public PromoCodeDto update(@PathVariable long id, @Valid @RequestBody PromoCodeUpdateRequest request) {
        return promoCodes.update(id, request);
    }

    @PutMapping("/{id}/active")
    public PromoCodeDto setActive(@PathVariable long id, @Valid @RequestBody PromoCodeActiveRequest request) {
        return promoCodes.setActive(id, request.active());
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable long id) {
        promoCodes.delete(id);
    }
}
