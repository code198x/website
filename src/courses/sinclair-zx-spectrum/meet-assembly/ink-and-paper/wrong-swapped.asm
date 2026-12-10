; expect: the wrong way round
; Meet Assembly, stage 4: ink and paper.
; The pixels are yellow on blue.
 org 32768
start:
 ld a,%11000011      ; the eight pixels
 ld ($4000),a        ; the first byte of the screen
 ld a,49
 ld ($5800),a
hold:
 jr hold
 end start
