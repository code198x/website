; Meet Assembly, stage 4: ink and paper.
; The pixels are black on white. Make them yellow on blue.
 org 32768
start:
 ld a,%11000011      ; the eight pixels
 ld ($4000),a        ; the first byte of the screen
                     ; your two instructions go here
hold:
 jr hold
 end start
