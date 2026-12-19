
import java.util.Optional;

public interface ApplicationRepository extends JpaRepository<Application, Long> {
    Optional<Application> findByUsername(String username);
    Optional<Application> findByEmail(String email);
}
