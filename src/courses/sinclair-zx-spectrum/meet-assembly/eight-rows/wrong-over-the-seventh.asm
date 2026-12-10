; expect: over the seventh row
; Meet Assembly, stage 5: build an eight-row shape.
; Seven rows of the character are drawn. Write the eighth.
 org 32768
start:
 ld a,%00011000
 ld ($4000),a        ; row 1
 ld a,%00111100
 ld ($4100),a        ; row 2
 ld a,%01111110
 ld ($4200),a
 ld a,%11011011
 ld ($4300),a
 ld a,%11111111
 ld ($4400),a
 ld a,%00111100
 ld ($4500),a
 ld a,%01100110
 ld ($4600),a
 ld a,%01000010
 ld ($4600),a
hold:
 jr hold
 end start
