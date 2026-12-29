/** @emu198x/player ships its machine modules without types. These are the parts the BBC Micro's stages use. */
declare module '@emu198x/player/modules/acorn-bbc-micro/emu198x_fleet_web.js' {
  export class Fleet {
    constructor(family: string, variant: string);
    firmware(id: string, bytes: Uint8Array): void;
    boot(): void;
    step(): void;
    key(name: string, pressed: boolean): void;
    pixels(): Uint8Array;
    width(): number;
    height(): number;
    frame_ms(): number;
    /** Asks for stereo sound at this many samples a second. */
    configure_audio(rate: number): void;
    /** Takes the sound made since the last call: left and right in turn. */
    audio(): Float32Array;
    readMemory(address: number, length: number): Uint8Array;
    writeMemory(address: number, bytes: Uint8Array): void;
    load(slot: string, bytes: Uint8Array): void;
    export_media(slot: string): Uint8Array;
    save_state(): Uint8Array;
    restore_state(bytes: Uint8Array): void;
    free(): void;
  }
  export default function init(options?: { module_or_path: unknown }): Promise<unknown>;
}
