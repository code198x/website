; A sprite at any pixel, stage 6: flip pixels to move.
; The old place is remembered, and the ship is only redrawn when it has moved.
 org 32768
SHIP_ROW equ 160
start:
 ld sp,$FCF0
 call clear
 call draw_stars
 ld a,(ship_x)
 ld e,a
 ld d,SHIP_ROW
 call draw_ship      ; flip the ship on where it starts
main:
 halt                ; wait for the next frame
 ld a,(ship_x)
 ld (old_x),a        ; remember where the ship is
 call steer
 ld a,(old_x)
 ld hl,ship_x
 cp (hl)
 jr z,main           ; it has not moved, so leave it alone
 ld e,a
 ld d,SHIP_ROW
 call draw_ship      ; flip it off at its old place
 ld a,(ship_x)
 ld e,a
 ld d,SHIP_ROW
 call draw_ship      ; flip it on at its new place
 jr main

; O moves the ship left and P moves it right, two pixels at a time.
steer:
 ld bc,$DFFE
 in a,(c)
 and 3
 cp 1
 jr z,steer_left
 cp 2
 ret nz
 ld a,(ship_x)
 add a,2
 cp 225
 jr c,steer_store
 ld a,224
 jr steer_store
steer_left:
 ld a,(ship_x)
 sub 2
 cp 8
 jr nc,steer_store
 ld a,8
steer_store:
 ld (ship_x),a
 ret

ship_x: defb 116
old_x: defb 116

 include "flip.inc"     ; draw_ship, which flips the ship on or off
 include "address.inc"  ; pixel_address and next_row
 include "plot.inc"     ; plot
 include "starfield.inc"; draw_stars
 include "helpers.inc"  ; clear
 include "ship.inc"         ; the ship's eight copies
 include "stars.inc"        ; the table of stars
 end start
