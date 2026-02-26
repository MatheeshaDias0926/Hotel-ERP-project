package com.hotelerp.roommanagement.controller;

import com.hotelerp.roommanagement.dto.BookingRequestDTO;
import com.hotelerp.roommanagement.dto.RoomDTO;
import com.hotelerp.roommanagement.dto.RoomStatusResponse;
import com.hotelerp.roommanagement.model.entity.Room;
import com.hotelerp.roommanagement.model.entity.Booking;
import com.hotelerp.roommanagement.repository.RoomRepository;
import com.hotelerp.roommanagement.service.BookingService;
import com.hotelerp.roommanagement.service.RoomService;
import jakarta.validation.Valid;
import org.springframework.data.domain.PageRequest;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api")
@CrossOrigin(origins = "*")
public class RoomController {

    private final RoomService roomService;
    private final RoomRepository roomRepository;
    private final BookingService bookingService;

    public RoomController(RoomService roomService, RoomRepository roomRepository, BookingService bookingService) {
        this.roomService = roomService;
        this.roomRepository = roomRepository;
        this.bookingService = bookingService;
    }

    @PostMapping("/rooms")
    @ResponseStatus(HttpStatus.CREATED)
    public RoomDTO addRoom(@Valid @RequestBody Room room) {
        Room saved = roomService.addRoom(room);
        return mapToRoomDTO(saved);
    }

    @PutMapping("/rooms/{id}")
    public RoomDTO updateRoom(@PathVariable Long id, @Valid @RequestBody Room roomDetails) {
        Room room = roomRepository.findById(id)
                .orElseThrow(() -> new jakarta.persistence.EntityNotFoundException("Room not found"));
        room.setRoomNumber(roomDetails.getRoomNumber());
        room.setRoomType(roomDetails.getRoomType());
        room.setCapacity(roomDetails.getCapacity());
        room.setBasePrice(roomDetails.getBasePrice());
        room.setStatus(roomDetails.getStatus());
        room.setImageUrl(roomDetails.getImageUrl());
        return mapToRoomDTO(roomRepository.save(room));
    }

    @DeleteMapping("/rooms/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteRoom(@PathVariable Long id) {
        roomRepository.deleteById(id);
    }

    @GetMapping("/rooms")
    public List<RoomDTO> getAllRooms() {
        return roomService.getAllRooms().stream().map(this::mapToRoomDTO).collect(Collectors.toList());
    }

    @GetMapping("/rooms/available")
    public List<RoomDTO> getAvailableRooms(
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate checkIn,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate checkOut) {
        return roomRepository.findAvailableRooms(checkIn, checkOut)
                .stream().map(this::mapToRoomDTO).collect(Collectors.toList());
    }

    @PostMapping("/bookings")
    @ResponseStatus(HttpStatus.CREATED)
    public Map<String, Object> createBooking(@Valid @RequestBody BookingRequestDTO request) {
        Booking booking = bookingService.createBooking(request);
        Map<String, Object> response = new HashMap<>();
        response.put("bookingId", booking.getId());
        response.put("totalPrice", booking.getTotalPrice());
        response.put("status", "SUCCESS");
        return response;
    }

    @GetMapping("/rooms/status")
    public List<RoomStatusResponse> getRoomsStatus() {
        return roomService.getAllRooms().stream()
                .map(r -> new RoomStatusResponse(r.getRoomNumber(), r.getStatus()))
                .collect(Collectors.toList());
    }

    @GetMapping("/rooms/status-summary")
    public List<Object[]> getRoomStatusSummary() {
        return roomRepository.countRoomsByStatus();
    }

    @GetMapping("/analytics/occupancy")
    public Map<String, List<Object[]>> getOccupancyAnalytics() {
        Map<String, List<Object[]>> analytics = new HashMap<>();
        analytics.put("topBooked", roomRepository.findMostBookedRooms(PageRequest.of(0, 5)));
        analytics.put("leastBooked", roomRepository.findLeastBookedRooms(PageRequest.of(0, 5)));
        return analytics;
    }

    private RoomDTO mapToRoomDTO(Room room) {
        RoomDTO dto = new RoomDTO();
        dto.setId(room.getId());
        dto.setRoomNumber(room.getRoomNumber());
        dto.setRoomType(room.getRoomType());
        dto.setCapacity(room.getCapacity());
        dto.setBasePrice(room.getBasePrice());
        dto.setStatus(room.getStatus());
        dto.setImageUrl(room.getImageUrl());
        return dto;
    }
}
