# Full Spring Boot Implementation Plan: Room Management Module

## 🏗️ Phase 1: Persistence Layer & Data Modeling

### 1. Database Schema

We will create a strict SQL migration script (`V1__init_schema.sql`) for Microsoft SQL Server ensuring data integrity:

- **`rooms` table**: `id`, `room_number` (unique), `room_type` (Enum), `capacity` (validation check), `base_price`, `status` (Enum), `photo_url` (VARCHAR(MAX)).
- **`bookings` table**: `id`, `room_id` (FK to rooms), `check_in_date`, `check_out_date`, `guest_count`, `total_price`.

### 2. Spring Boot Entity Classes

- **Room Entity**: Annotated with `@Entity`. Uses `@Enumerated(EnumType.STRING)` for `RoomType` and `RoomStatus`. Enforces `@Min(1)` on `capacity`.
- **Booking Entity**: Annotated with `@Entity`. Contains a `@ManyToOne(fetch = FetchType.LAZY)` relationship mapping back to `Room`. Dates mapped to `LocalDate`.
- **Enums**: `RoomType` (SINGLE, DOUBLE, SUITE, DELUXE) and `RoomStatus` (AVAILABLE, OCCUPIED, RESERVED, CLEANING, MAINTENANCE) created in the `model.enums` package.

## 🛠️ Phase 2: DTOs, Repositories & Business Logic

### 1. Data Transfer Objects (DTOs)

- **RoomDTO**: To map out Room entity details safely, including the `photoUrl`.
- **BookingRequestDTO**: Contains `roomId`, `checkInDate`, `checkOutDate`, and `guestCount` for validation. Uses `@NotNull` and `@FutureOrPresent` annotations.
- **RoomStatusResponse**: Simple projection mapping a RoomNumber to its CurrentStatus.

### 2. Repositories (JPA & Custom Queries)

- **RoomRepository** methods:
  - `findMostBookedRooms(Pageable pageable)`: Orders `COUNT(b)` descending.
  - `findLeastBookedRooms(Pageable pageable)`: Orders `COUNT(b)` ascending.
  - `existsOverlappingBooking(roomId, start, end)`: Checks if a date range overlaps for a given `roomId`.

### 3. Business Logic (The "Brain")

- **BookingService (`createBooking`)**:
  - **Availability Validation**: Queries `existsOverlappingBooking`. If true, throws a `ResponseStatusException(CONFLICT, "Room already booked")` or `DoubleBookingException`.
  - **Capacity Validation**: Refuses booking with a `BadRequestException` if `guestCount` > `room.capacity`.
  - **Dynamic Pricing Logic**: Iterates `checkIn` to `checkOut`. If day is Saturday/Sunday, daily price = `basePrice * 1.2`. Totals the prices.
  - **Status Sync**: Saves booking and transitions the referenced room to `RESERVED`.

## 📊 Phase 3: Analytics & REST Controller

### 1. REST Controller (`RoomController`)

- **`POST/GET /api/rooms`**: List/Add room records.
- **`GET /api/rooms/available`**: Returns available rooms parameterized by `checkIn` and `checkOut`.
- **`POST /api/bookings`**: Processes booking requests, delegating to `BookingService`.
- **`GET /api/rooms/status`**: Complete snapshot of all rooms and their real-time status.
- **`GET /api/analytics/occupancy`**: Top 5 and Bottom 5 booked rooms using custom repository queries.

### 2. Global Exception Handler

Using `@RestControllerAdvice`:

- Maps `EntityNotFoundException` \u2192 `404 Not Found`
- Maps `IllegalStateException` (Double Booking overlaps) \u2192 `409 Conflict`
- Maps `MethodArgumentNotValidException` (Validation failures) \u2192 `400 Bad Request`

## 🛠️ Micro-Instructions Checklist

- [ ] Use Spring Boot Starter Validation for input DTOs.
- [ ] Use MapStruct (or manual mappers) to cleanly transform Entities to DTOs.
- [ ] Implement robust date logic with `LocalDate` and `ChronoUnit.DAYS`.
- [ ] Add SLF4J logging for booking attempts and fallback scenarios.
- [ ] Handle real-time status shifts (e.g., migrating `RESERVED` \u2192 `OCCUPIED`).
