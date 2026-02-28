IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='rooms' and xtype='U')
BEGIN
    CREATE TABLE rooms (
        id BIGINT IDENTITY(1,1) PRIMARY KEY,
        room_number VARCHAR(50) UNIQUE NOT NULL,
        room_type VARCHAR(50) NOT NULL,
        capacity INT NOT NULL CHECK (capacity >= 1),
        base_price DECIMAL(15, 2) NOT NULL,
        status VARCHAR(50) NOT NULL,
        photo_url VARCHAR(MAX)
    );
END

IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='bookings' and xtype='U')
BEGIN
    CREATE TABLE bookings (
        id BIGINT IDENTITY(1,1) PRIMARY KEY,
        room_id BIGINT NOT NULL,
        check_in_date DATE NOT NULL,
        check_out_date DATE NOT NULL,
        guest_count INT NOT NULL,
        total_price DECIMAL(15, 2) NOT NULL,
        CONSTRAINT fk_bookings_room_id FOREIGN KEY (room_id) REFERENCES rooms (id) ON DELETE CASCADE
    );
END

IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='users' and xtype='U')
BEGIN
    CREATE TABLE users (
        id BIGINT IDENTITY(1,1) PRIMARY KEY,
        username VARCHAR(255) UNIQUE NOT NULL,
        password VARCHAR(255) NOT NULL,
        role VARCHAR(50) NOT NULL
    );
END
