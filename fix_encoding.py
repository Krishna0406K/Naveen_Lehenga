import os
import re

f = 'src/app/admin/customers/page.tsx'
with open(f, 'r', encoding='utf-8', errors='ignore') as file:
    content = file.read()

content = re.sub(r'<td className="px-6 py-4 font-bold text-gray-900">.*?\{c\.spent\.toLocaleString', '<td className="px-6 py-4 font-bold text-gray-900">Rs. {c.spent.toLocaleString', content)

with open(f, 'w', encoding='utf-8') as file:
    file.write(content)

print("Done fixing customers page.")

f2 = 'src/app/checkout/page.tsx'
with open(f2, 'r', encoding='utf-8', errors='ignore') as file:
    content2 = file.read()

content2 = re.sub(r'>.*?\{shipping\.toLocaleString', '>Rs. {shipping.toLocaleString', content2)
content2 = re.sub(r'>.*?\{cartTotal\.toLocaleString', '>Rs. {cartTotal.toLocaleString', content2)
content2 = re.sub(r'>.*?\{total\.toLocaleString', '>Rs. {total.toLocaleString', content2)

with open(f2, 'w', encoding='utf-8') as file:
    file.write(content2)

print("Done fixing checkout page.")
