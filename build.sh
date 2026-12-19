#!/bin/sh
set -eu

# Both seasons use the current league pages and access-code handlers.
mkdir -p public
cp -R season1/*.html season1/css season1/data season1/fonts season1/images season1/js public/
# Only the title screen is public from Season 2.
cp season2/landing/* public/
