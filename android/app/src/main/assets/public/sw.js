/**
 * Copyright 2018 Google Inc. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *     http://www.apache.org/licenses/LICENSE-2.0
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */

// If the loader is already loaded, just stop.
if (!self.define) {
  let registry = {};

  // Used for `eval` and `importScripts` where we can't get script URL by other means.
  // In both cases, it's safe to use a global var because those functions are synchronous.
  let nextDefineUri;

  const singleRequire = (uri, parentUri) => {
    uri = new URL(uri + ".js", parentUri).href;
    return registry[uri] || (
      
        new Promise(resolve => {
          if ("document" in self) {
            const script = document.createElement("script");
            script.src = uri;
            script.onload = resolve;
            document.head.appendChild(script);
          } else {
            nextDefineUri = uri;
            importScripts(uri);
            resolve();
          }
        })
      
      .then(() => {
        let promise = registry[uri];
        if (!promise) {
          throw new Error(`Module ${uri} didn’t register its module`);
        }
        return promise;
      })
    );
  };

  self.define = (depsNames, factory) => {
    const uri = nextDefineUri || ("document" in self ? document.currentScript.src : "") || location.href;
    if (registry[uri]) {
      // Module is already loading or loaded.
      return;
    }
    let exports = {};
    const require = depUri => singleRequire(depUri, uri);
    const specialDeps = {
      module: { uri },
      exports,
      require
    };
    registry[uri] = Promise.all(depsNames.map(
      depName => specialDeps[depName] || require(depName)
    )).then(deps => {
      factory(...deps);
      return exports;
    });
  };
}
define(['./workbox-afac4cd2'], (function (workbox) { 'use strict';

  self.skipWaiting();
  workbox.clientsClaim();
  /**
   * The precacheAndRoute() method efficiently caches and responds to
   * requests for URLs in the manifest.
   * See https://goo.gl/S9QRab
   */
  workbox.precacheAndRoute([{
    "url": "registerSW.js",
    "revision": "1872c500de691dce40960bb85481de07"
  }, {
    "url": "pwa-maskable-512x512.png",
    "revision": "8613c5ce46f1a39379e4235bcae5ca8b"
  }, {
    "url": "pwa-512x512.png",
    "revision": "a536ce7600cf89d9949b67bc8f7469fe"
  }, {
    "url": "pwa-192x192.png",
    "revision": "4d2dbe962dc749a227956f9693f3f166"
  }, {
    "url": "index.html",
    "revision": "76244b19e4579e632e83734001ece51a"
  }, {
    "url": "icon.svg",
    "revision": "08fc5a3a83d12476e298faccb4e6f2a5"
  }, {
    "url": "apple-touch-icon.png",
    "revision": "c4255afab37ab324d6e7099eb91f14bb"
  }, {
    "url": "assets/index-fG0DQMXr.css",
    "revision": null
  }, {
    "url": "assets/index-c8FvZVs5.js",
    "revision": null
  }, {
    "url": "assets/aistudio/index_4965e89a.html",
    "revision": null
  }, {
    "url": "apple-touch-icon.png",
    "revision": "c4255afab37ab324d6e7099eb91f14bb"
  }, {
    "url": "icon.svg",
    "revision": "08fc5a3a83d12476e298faccb4e6f2a5"
  }, {
    "url": "pwa-192x192.png",
    "revision": "4d2dbe962dc749a227956f9693f3f166"
  }, {
    "url": "pwa-512x512.png",
    "revision": "a536ce7600cf89d9949b67bc8f7469fe"
  }, {
    "url": "pwa-maskable-512x512.png",
    "revision": "8613c5ce46f1a39379e4235bcae5ca8b"
  }, {
    "url": "manifest.webmanifest",
    "revision": "24a5f297c555e977ea26dc1119c606b9"
  }], {});
  workbox.cleanupOutdatedCaches();
  workbox.registerRoute(new workbox.NavigationRoute(workbox.createHandlerBoundToURL("index.html")));
  workbox.registerRoute(/^https:\/\/fonts\.googleapis\.com\/.*/i, new workbox.CacheFirst({
    "cacheName": "google-fonts-cache",
    plugins: [new workbox.ExpirationPlugin({
      maxEntries: 10,
      maxAgeSeconds: 31536000
    }), new workbox.CacheableResponsePlugin({
      statuses: [0, 200]
    })]
  }), 'GET');
  workbox.registerRoute(/^https:\/\/fonts\.gstatic\.com\/.*/i, new workbox.CacheFirst({
    "cacheName": "gstatic-fonts-cache",
    plugins: [new workbox.ExpirationPlugin({
      maxEntries: 10,
      maxAgeSeconds: 31536000
    }), new workbox.CacheableResponsePlugin({
      statuses: [0, 200]
    })]
  }), 'GET');

}));
