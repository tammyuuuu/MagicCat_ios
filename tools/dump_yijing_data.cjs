// Dump YIJING_TEXT into JSON for the 朱雀·周易签 build.
const fs = require('node:fs'), vm = require('node:vm'), path = require('node:path')
const root = path.resolve(__dirname, '..')
const context = {}
vm.createContext(context)
vm.runInContext(fs.readFileSync(path.join(root, 'yijing_data.js'), 'utf8'), context)
const text = vm.runInContext('YIJING_TEXT', context)
fs.writeFileSync(path.join(root, 'tools', '_yijing_dump.json'), JSON.stringify(text), 'utf8')
console.log('yijing dump', Object.keys(text).length)
