package pl.banalna.setting;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record AboutContentRequest(@NotBlank @Size(max = 20000) String content) {
}
