; A sprite at any pixel, stage 1: carry a pixel into the next byte.
; The wing moves one pixel right. Make it move three.
 org 32768
WING equ %11111101      ; eight pixels of the ship's wing
start:
 di
 ld sp,$FCF0
 call clear
 ld h,WING           ; H holds the pixels
 ld l,0              ; L catches the pixels that fall off H
 ld b,1              ; how many pixels to move
shift:
 srl h               ; move H right; its last pixel goes to the carry
 rr l                ; move L right; the carry comes in at its left
 djnz shift
 ld a,h
 ld ($4800),a        ; the screen byte at row 64, column 0
 ld a,l
 ld ($4801),a        ; and the byte beside it
 call show           ; and show them large
hold:
 jr hold

; Show the two screen bytes large, with a square for each pixel.
show:
 ld a,($4800)
 ld d,a
 ld a,($4801)
 ld e,a
 ld hl,$5800+12*32+8 ; the colour of the square at line 12, column 8
 ld b,16
show_square:
 sla e
 rl d                ; the leftmost pixel moves into the carry
 ld a,%00001000      ; a dark pixel: a blue square
 jr nc,show_paint
 ld a,%01111000      ; a lit pixel: a bright white square
show_paint:
 ld (hl),a
 inc hl
 djnz show_square
 ret

; Clear the screen: black paper, white ink.
clear:
 xor a
 out ($FE),a
 ld hl,$4000
 ld de,$4001
 ld bc,6143
 ld (hl),a
 ldir
 ld hl,$5800
 ld de,$5801
 ld bc,767
 ld (hl),$47
 ldir
 ret
 end start
