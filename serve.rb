# Runs the website on this Mac at http://127.0.0.1:8000
# Start it from this folder with:  ruby serve.rb      (stop it with Ctrl + C)
#
# Unlike "ruby -run -e httpd", this tells the browser to check for a newer
# version of each file before reusing its saved copy, so changes always show
# up without a hard refresh.
require "webrick"

port = (ARGV[0] || 8000).to_i
server = WEBrick::HTTPServer.new(
  Port: port,
  BindAddress: "127.0.0.1",
  DocumentRoot: __dir__,
  RequestCallback: ->(_req, res) { res["Cache-Control"] = "no-cache" }
)
trap("INT") { server.shutdown }
trap("TERM") { server.shutdown }
puts "Whitefield website running at http://127.0.0.1:#{port}/index.html  (press Ctrl + C to stop)"
server.start
