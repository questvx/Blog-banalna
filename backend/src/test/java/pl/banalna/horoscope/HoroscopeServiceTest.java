package pl.banalna.horoscope;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.temporal.TemporalAdjusters;
import java.util.Optional;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

@ExtendWith(MockitoExtension.class)
class HoroscopeServiceTest {

    @Mock
    private HoroscopeWeekRepository horoscopeWeekRepository;

    @InjectMocks
    private HoroscopeService horoscopeService;

    @Test
    void returnsMostRecentPublishedHoroscopeWhenCurrentWeekIsMissing() {
        LocalDate currentWeekStart = currentWeekStart();
        LocalDate previousWeekStart = currentWeekStart.minusWeeks(1);
        HoroscopeWeek previousWeek = new HoroscopeWeek(previousWeekStart);
        previousWeek.getSigns().put(HoroscopeSign.ARIES, "Dobry tydzień.");
        when(horoscopeWeekRepository
                .findFirstByWeekStartLessThanEqualOrderByWeekStartDesc(currentWeekStart))
                .thenReturn(Optional.of(previousWeek));

        HoroscopeWeekResponse response = horoscopeService.findCurrent();

        assertEquals(previousWeekStart, response.weekStart());
        assertEquals("Dobry tydzień.", response.signs().get(HoroscopeSign.ARIES));
    }

    @Test
    void returnsNotFoundWhenNoHoroscopeHasBeenPublishedYet() {
        LocalDate currentWeekStart = currentWeekStart();
        when(horoscopeWeekRepository
                .findFirstByWeekStartLessThanEqualOrderByWeekStartDesc(currentWeekStart))
                .thenReturn(Optional.empty());

        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class,
                () -> horoscopeService.findCurrent());

        assertEquals(HttpStatus.NOT_FOUND, exception.getStatusCode());
        verify(horoscopeWeekRepository)
                .findFirstByWeekStartLessThanEqualOrderByWeekStartDesc(currentWeekStart);
    }

    private LocalDate currentWeekStart() {
        return LocalDate.now(ZoneId.of("Europe/Warsaw"))
                .with(TemporalAdjusters.previousOrSame(DayOfWeek.MONDAY));
    }
}
