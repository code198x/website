; Stage 5's draw_ship, changed to flip each byte onto the screen instead of writing it.

; Flip the ship's pixels, with its top-left corner at row D, column E.
; Call it once and the ship appears. Call it again in the same place and the
; ship is gone, with whatever was behind it put back.
draw_ship:
 push de
 ld a,e
 and 7
 ld l,a
 ld h,0
 add hl,hl
 add hl,hl
 add hl,hl
 add hl,hl
 add hl,hl
 add hl,hl
 ld de,ship_sprites
 add hl,de
 ld (copy),hl
 pop de
 call pixel_address
 ld de,(copy)
 ld b,16
draw_ship_row:
 push hl
 ld a,(de)
 xor (hl)
 ld (hl),a
 inc de
 inc hl
 ld a,(de)
 xor (hl)
 ld (hl),a
 inc de
 inc hl
 ld a,(de)
 xor (hl)
 ld (hl),a
 inc de
 inc hl
 ld a,(de)
 xor (hl)
 ld (hl),a
 inc de
 inc hl
 pop hl
 call next_row
 djnz draw_ship_row
 ret
copy: defw 0
