/**
 * Web Audio API JavaScript Bindings
 */

#pragma once

namespace mystral {
namespace js {
class Engine;
}

namespace audio {

/**
 * Initialize Web Audio API bindings (AudioContext, etc.)
 */
void initializeAudioBindings(js::Engine* engine);

/**
 * Fire onended for source nodes that finished playing.
 * Call once per frame on the JS thread.
 */
void processAudioEvents();

/**
 * Cleanup all audio resources (call before destroying JS engine)
 */
void cleanupAudioBindings();

}  // namespace audio
}  // namespace mystral
