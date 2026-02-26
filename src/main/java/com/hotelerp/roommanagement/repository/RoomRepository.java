package com.hotelerp.roommanagement.repository;

import com.hotelerp.roommanagement.model.entity.Room;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.List;

@Repository
public interface RoomRepository extends JpaRepository<Room, Long> {

    @Query("SELECT b.room, COUNT(b) FROM Booking b GROUP BY b.room ORDER BY COUNT(b) DESC")
    List<Object[]> findMostBookedRooms(Pageable pageable);

    @Query("SELECT b.room, COUNT(b) FROM Booking b GROUP BY b.room ORDER BY COUNT(b) ASC")
    List<Object[]> findLeastBookedRooms(Pageable pageable);

    @Query("SELECT r.status, COUNT(r) FROM Room r GROUP BY r.status")
    List<Object[]> countRoomsByStatus();

    @Query("SELECT r FROM Room r WHERE r.id NOT IN (" +
            "SELECT b.room.id FROM Booking b " +
            "WHERE (:start < b.checkOutDate AND :end > b.checkInDate))")
    List<Room> findAvailableRooms(@Param("start") LocalDate start, @Param("end") LocalDate end);
}
