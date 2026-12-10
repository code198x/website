; Meet Assembly, stage 1: change the border.
; The border turns green.
 org 32768
start:
 ld a,$04            ; 4, written in hexadecimal
 out ($FE),a         ; send A to the border
hold:
 jr hold             ; stay here
 end start
