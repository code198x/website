; A sprite at any pixel, stage 1: carry a pixel into the next byte.
; Three pixels right, written out without a loop.
 org 32768
WING equ %11111101      ; eight pixels of the ship's wing
start:
 di
 ld sp,$FCF0
 call clear
 ld h,WING           ; H holds the pixels
 ld l,0              ; L catches the pixels that fall off H
 srl h
 rr l
 srl h
 rr l
 srl h
 rr l
 ld a,h
 ld ($4800),a        ; the screen byte at row 64, column 0
 ld a,l
 ld ($4801),a        ; and the byte beside it
hold:
 jr hold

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
