# tutor-mfe runs `make OPENEDX_ATLAS_PULL=true ATLAS_OPTIONS=... pull_translations` while building
# every MFE image, so this target must exist.
#
# The app's strings are not in openedx/openedx-translations yet: nothing to pull. The header and
# footer bring their own translations (src/index.jsx). When translations exist, pull them here
# with `atlas pull $(ATLAS_OPTIONS) ...` into src/i18n/messages, like the core MFEs.
pull_translations:
	@echo "year-in-review: no translations to pull yet"
	@mkdir -p src/i18n/messages

.PHONY: pull_translations
