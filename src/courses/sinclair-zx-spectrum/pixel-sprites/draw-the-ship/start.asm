; A sprite at any pixel, stage 5: draw the whole ship.
; Every ship snaps to the nearest byte. Make draw_ship pick the copy that fits its column.
 org 32768
SHIP_ROW equ 160
start:
 di
 ld sp,$FCF0
 call clear
 call draw_stars
 ld d,SHIP_ROW
 ld e,77            ; the first ship's column
 call draw_ship
 ld d,SHIP_ROW
 ld e,116           ; the second
 call draw_ship
 ld d,SHIP_ROW
 ld e,187           ; the third
 call draw_ship
hold:
 jr hold

; Draw the ship with its top-left corner at row D, column E.
draw_ship:
 push de
 xor a              ; the copy to use: always copy 0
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
 ld (hl),a
 inc de
 inc hl
 ld a,(de)
 ld (hl),a
 inc de
 inc hl
 ld a,(de)
 ld (hl),a
 inc de
 inc hl
 ld a,(de)
 ld (hl),a
 inc de
 inc hl
 pop hl
 call next_row
 djnz draw_ship_row
 ret
copy: defw 0

 include "address.inc"  ; pixel_address and next_row
 include "plot.inc"     ; plot
 include "starfield.inc"; draw_stars
 include "helpers.inc"  ; clear
 include "ship.inc"         ; the ship's eight copies
 include "stars.inc"        ; the table of stars
 end start
