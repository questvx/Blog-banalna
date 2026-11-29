package pl.banalna.hormone;

import java.util.List;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.Size;

public record HormoneContentRequest(@NotEmpty @Size(min = 5, max = 5) List<@Valid HormoneMoodContent> moods) {
}
