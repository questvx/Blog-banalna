package pl.banalna.hormone;

import java.util.List;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.Size;

public record HormoneMoodContent(
        @NotBlank @Size(max = 100) String id,
        @NotBlank @Size(max = 100) String name,
        @NotBlank @Size(max = 1000) String shortDescription,
        @NotEmpty @Size(max = 5) List<@Valid HormoneMoodSectionContent> sections) {
}
