Pod::Spec.new do |s|
  s.name           = 'WesaalWidget'
  s.version        = '1.0.0'
  s.summary        = 'Writes the widget snapshot into the shared App Group.'
  s.description    = 'The app hands the widget one small JSON file; this module writes it and asks WidgetKit to reload.'
  s.author         = ''
  s.homepage       = 'https://github.com/dvgabr/wesaal'
  s.platforms      = { :ios => '15.1' }
  s.source         = { git: '' }
  s.static_framework = true

  s.dependency 'ExpoModulesCore'

  s.pod_target_xcconfig = {
    'DEFINES_MODULE' => 'YES',
    'SWIFT_COMPILATION_MODE' => 'wholemodule'
  }

  s.source_files = "**/*.{h,m,mm,swift}"
end
