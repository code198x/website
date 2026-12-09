; A sprite at any pixel, stage 4: light a pixel.
; Every star lands on the same pixel, in the top corner. Give each its own place.
 org 32768
start:
 di
 ld sp,$FCF0
 call clear
 ld ix,stars         ; IX points at the first star
 ld c,STARS          ; C counts the stars still to light
 ld de,0             ; row 0, column 0: where every star is drawn for now
next_star:
 ; Load this star's column into E and its row into D.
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
