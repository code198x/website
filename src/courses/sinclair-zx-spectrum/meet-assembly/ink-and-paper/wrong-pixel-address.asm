; expect: The pixel byte at $4000
; Meet Assembly, stage 4: ink and paper.
; The pixels are yellow on blue.
 org 32768
start:
 ld a,%11000011      ; the eight pixels
 ld ($4000),a        ; the first byte of the screen
 ld a,14
 ld ($4000),a
hold:
 jr hold
 end start
