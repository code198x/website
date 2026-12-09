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

 include "helpers.inc"  ; clear and show
 end start
