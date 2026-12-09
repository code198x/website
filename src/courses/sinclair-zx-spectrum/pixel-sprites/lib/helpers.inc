; Finished routines the course supplies: clear the screen, and show two bytes large.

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
