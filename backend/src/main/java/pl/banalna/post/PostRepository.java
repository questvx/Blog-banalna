package pl.banalna.post;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

public interface PostRepository extends JpaRepository<Post, Long> {
	List<Post> findAllByStatusAndPublishedDateLessThanEqualOrderByPublishedDateDesc(
			PostStatus status, LocalDate publishedDate);

	Optional<Post> findByIdAndStatusAndPublishedDateLessThanEqual(
			Long id, PostStatus status, LocalDate publishedDate);
}