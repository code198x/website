; Meet Assembly, stage 7: draw with a counted loop.
; The loop copies a row and counts, but never moves on. Add the two steps.
 org 32768
start:
 ld hl,character     ; HL points at the picture
 ld de,$4000         ; DE points at the screen
 ld b,8              ; B counts the rows
row:
 ld a,(hl)           ; read a row of the picture
 ld (de),a           ; copy it to the screen
 inc hl              ; the next byte of the picture
 inc d               ; the next row of the screen, 256 further on
 djnz row            ; one off B, and round again until B is zero
hold:
 jr hold
character:
 defb %00011000
 defb %00111100
 defb %01111110
 defb %11011011
 defb %11111111
 defb %00111100
 defb %01100110
 defb %01000010
 end start
