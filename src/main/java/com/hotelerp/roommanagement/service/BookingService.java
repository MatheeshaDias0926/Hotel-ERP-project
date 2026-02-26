package com.hotelerp.roommanagement.service;

import com.hotelerp.roommanagement.dto.BookingRequestDTO;
import com.hotelerp.roommanagement.exception.CapacityExceededException;
import com.hotelerp.roommanagement.exception.DoubleBookingException;
import com.hotelerp.roommanagement.model.entity.Booking;
import com.hotelerp.roommanagement.model.entity.Room;
import com.hotelerp.roommanagement.model.enums.RoomStatus;
import com.hotelerp.roommanagement.repository.BookingRepository;
import com.hotelerp.roommanagement.repository.RoomRepository;
import jakarta.persistence.EntityNotFoundException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;

@Service
public class BookingService {

    private static final Logger log = LoggerFactory.getLogger(BookingService.class);
    private final BookingRepository bookingRepository;
    private final RoomRepository roomRepository;

    public BookingService(BookingRepository bookingRepository, RoomRepository roomRepository) {
        this.bookingRepository = bookingRepository;
        this.roomRepository = roomRepository;
    }

    @Transactional
    public Booking createBooking(BookingRequestDTO request) {
        log.info("Attempting to create booking for room ID: {}", request.getRoomId());

        Room room = roomRepository.findById(request.getRoomId())
                .orElseThrow(() -> new EntityNotFoundException("Room not found with id " + request.getRoomId()));

        if (bookingRepository.existsOverlappingBooking(room.getId(), request.getCheckInDate(),
                request.getCheckOutDate())) {
            log.error("Double booking detected for room ID: {}", room.getId());
            throw new DoubleBookingException("Room already booked for the requested dates");
        }

        if (request.getGuestCount() > room.getCapacity()) {
            log.error("Capacity exceeded. Requested: {}, Max: {}", request.getGuestCount(), room.getCapacity());
            throw new CapacityExceededException("Guest count exceeds room capacity");
        }

        BigDecimal totalPrice = calculateDynamicPrice(room.getBasePrice(), request.getCheckInDate(),
                request.getCheckOutDate());

        Booking booking = new Booking();
        booking.setRoom(room);
        booking.setCheckInDate(request.getCheckInDate());
        booking.setCheckOutDate(request.getCheckOutDate());
        booking.setGuestCount(request.getGuestCount());
        booking.setTotalPrice(totalPrice);

        booking = bookingRepository.save(booking);

        room.setStatus(RoomStatus.RESERVED);
        roomRepository.save(room);

        log.info("Booking successfully created with ID: {}", booking.getId());
        return booking;
    }

    private BigDecimal calculateDynamicPrice(BigDecimal basePrice, LocalDate checkIn, LocalDate checkOut) {
        BigDecimal total = BigDecimal.ZERO;
        long days = ChronoUnit.DAYS.between(checkIn, checkOut);

        if (days <= 0) {
            throw new IllegalArgumentException("Check-out date must be strictly after Check-in date");
        }

        for (int i = 0; i < days; i++) {
            LocalDate current = checkIn.plusDays(i);
            DayOfWeek dayOfWeek = current.getDayOfWeek();
            BigDecimal dailyPrice = basePrice;

            if (dayOfWeek == DayOfWeek.SATURDAY || dayOfWeek == DayOfWeek.SUNDAY) {
                dailyPrice = basePrice.multiply(new BigDecimal("1.2"));
            }
            total = total.add(dailyPrice);
        }
        return total;
    }
}
