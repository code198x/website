; expect: at least eight
; Meet Assembly, stage 6: make it yours.
; The character is drawn from the eight bytes at the end. Make it your own.
 org 32768
start:
 ld a,(character)    ; read the first byte of the picture
 ld ($4000),a        ; and copy it to the screen
 ld a,(character+1)
 ld ($4100),a
 ld a,(character+2)
 ld ($4200),a
 ld a,(character+3)
 ld ($4300),a
 ld a,(character+4)
 ld ($4400),a
 ld a,(character+5)
 ld ($4500),a
 ld a,(character+6)
 ld ($4600),a
 ld a,(character+7)
 ld ($4700),a
hold:
 jr hold
character:
 defb %00000000      ; your character: change these eight bytes
 defb %00000000
 defb %00000000
 defb %00000000
 defb %00000000
 defb %00000000
 defb %00000000
 defb %00000000
 end start
