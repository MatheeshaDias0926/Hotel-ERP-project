package com.hotelerp.roommanagement.repository;

import com.hotelerp.roommanagement.model.entity.Booking;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;

@Repository
public interface BookingRepository extends JpaRepository<Booking, Long> {

    @Query("SELECT COUNT(b) > 0 FROM Booking b WHERE b.room.id = :roomId " +
            "AND (:start < b.checkOutDate AND :end > b.checkInDate)")
    boolean existsOverlappingBooking(@Param("roomId") Long roomId, @Param("start") LocalDate start,
            @Param("end") LocalDate end);
}
