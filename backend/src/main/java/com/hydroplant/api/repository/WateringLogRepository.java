package com.hydroplant.api.repository;

import com.hydroplant.api.model.WateringLog;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface WateringLogRepository extends JpaRepository<WateringLog, Long> {
    List<WateringLog> findTop10ByOrderByTimestampDesc();
}
