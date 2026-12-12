; expect: 00111100
; Meet Assembly, stage 3: a byte becomes pixels.
; The left four pixels are lit. Light the two at each end instead.
 org 32768
start:
 ld a,%00111100      ; the eight pixels
 ld ($4000),a        ; the first byte of the screen
hold:
 jr hold
 end start
