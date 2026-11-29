package pl.banalna.hormone;

import java.util.List;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.Size;

public record HormoneMoodSectionContent(
        @Size(max = 200) String heading,
        @NotEmpty @Size(max = 10) List<@NotBlank @Size(max = 5000) String> paragraphs) {
}
