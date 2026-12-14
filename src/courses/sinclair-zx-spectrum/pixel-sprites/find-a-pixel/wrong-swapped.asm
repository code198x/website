; expect: stars are not lit
; A sprite at any pixel, stage 4: light a pixel.
; Wrong: the column goes into D and the row into E, so every star is in the wrong place.
 org 32768
start:
 di
 ld sp,$FCF0
 call clear
 ld ix,stars         ; IX points at the first star
 ld c,STARS          ; C counts the stars still to light
next_star:
 ld d,(ix+0)
 ld e,(ix+1)
 call plot
 inc ix
 inc ix              ; on to the next star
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
