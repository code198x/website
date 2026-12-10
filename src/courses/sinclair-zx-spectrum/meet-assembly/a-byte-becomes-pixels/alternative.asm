; Meet Assembly, stage 3: a byte becomes pixels.
; The two pixels at each end are lit.
 org 32768
start:
 ld a,$C3            ; the same eight pixels, in hexadecimal
 ld ($4000),a        ; the first byte of the screen
hold:
 jr hold
 end start
