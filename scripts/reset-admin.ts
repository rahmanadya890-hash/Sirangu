
import { getPayload } from 'payload'
import config from '../src/payload.config'

async function main() {
  const payload = await getPayload({ config })

  const email = 'admin@sirangu.local'
  const password = 'SiranguAdmin123!'

  const result = await payload.find({
    collection: 'admins',
    where: {
      email: {
        equals: email,
      },
    },
    limit: 1,
    overrideAccess: true,
  })

  if (result.docs.length > 0) {
    await payload.update({
      collection: 'admins',
      id: result.docs[0].id,
      data: {
        email,
        password,
      },
      overrideAccess: true,
    })

    console.log('Akun admin berhasil diperbarui.')
  } else {
    await payload.create({
      collection: 'admins',
      data: {
        email,
        password,
      },
      overrideAccess: true,
    })

    console.log('Akun admin berhasil dibuat.')
  }

  console.log('Email:', email)
  console.log('Password:', password)

  process.exit(0)
}

main().catch((error) => {
  console.error('Gagal reset admin:', error)
  process.exit(1)
})
