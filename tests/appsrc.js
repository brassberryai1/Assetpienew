/* tests/appsrc.js - 3.13 split js/app.js into js/app/*.js; tests that read the app source as text get js/app.js followed by
 * every js/app/*.js file (sorted) as one string. 4.02: this helper was missing from the repository, so three tests could not run. */
'use strict';
var fs = require('fs'), path = require('path');
module.exports = function (root) {
  var dir = path.join(root, 'js', 'app');
  var files = [path.join(root, 'js', 'app.js')].concat(fs.readdirSync(dir).filter(function (f) { return /\.js$/.test(f); }).sort().map(function (f) { return path.join(dir, f); }));
  return files.map(function (f) { return fs.readFileSync(f, 'utf8'); }).join('\n');
};
