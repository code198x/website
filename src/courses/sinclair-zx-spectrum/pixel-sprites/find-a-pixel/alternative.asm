; A sprite at any pixel, stage 4: light a pixel.
; Every star is lit, walking the table with HL.
 org 32768
start:
 di
 ld sp,$FCF0
 call clear
 ld hl,stars
 ld c,STARS
next_star:
 ld e,(hl)
 inc hl
 ld d,(hl)
 inc hl
 push hl             ; plot uses HL for the address
 call plot
 pop hl
 dec c
 jr nz,next_star
hold:
 jr hold

; Light the pixel at row D, column E. D and E are kept.
plot:
 call pixel_address
 ld a,e
 and 7
 ld b,a
 ld a,$80
 jr z,plot_set
plot_shift:
 rrca
 djnz plot_shift
plot_set:
 or (hl)
 ld (hl),a
 ret

 include "address.inc"  ; pixel_address and next_row
 include "helpers.inc"  ; clear
 include "stars.inc"        ; the table of stars
 end start
