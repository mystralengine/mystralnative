/**
 * stb_vorbis implementation.
 *
 * Compiled once, as C, in its own file (like stb_impl.cpp for stb_image).
 * STB_VORBIS_NO_STDIO drops the file API: decodeAudioData only gets memory.
 */

#define STB_VORBIS_NO_STDIO 1

#include "stb_vorbis.c"
