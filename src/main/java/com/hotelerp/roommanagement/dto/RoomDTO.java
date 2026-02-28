package com.hotelerp.roommanagement.dto;

import com.hotelerp.roommanagement.model.enums.RoomStatus;
import com.hotelerp.roommanagement.model.enums.RoomType;
import lombok.Data;
import java.math.BigDecimal;

@Data
public class RoomDTO {
    private Long id;
    private String roomNumber;
    private RoomType roomType;
    private Integer capacity;
    private BigDecimal basePrice;
    private RoomStatus status;
    private String photoUrl;
}
