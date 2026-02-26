package com.hotelerp.roommanagement.dto;

import com.hotelerp.roommanagement.model.enums.RoomStatus;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class RoomStatusResponse {
    private String roomNumber;
    private RoomStatus status;
}
