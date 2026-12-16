
self.addEventListener('push', (event) => {
  let data = {
    title: 'WeatherPro',
    body: 'Ada informasi cuaca terbaru.',
    url: '/'
  }

  if (event.data) {
    try {
      data = {
        ...data,
        ...event.data.json()
      }
    } catch (error) {
      data.body = event.data.text()
    }
  }

  const options = {
    body: data.body,
    icon: '/weather-icon-192.png',
    badge: '/weather-icon-192.png',
    vibrate: [200, 100, 200],
    data: {
      url: data.url || '/'
    }
  }

  event.waitUntil(
    self.registration.showNotification(data.title, options)
  )
})

self.addEventListener('notificationclick', (event) => {
  event.notification.close()

  const url = event.notification.data?.url || '/'

  event.waitUntil(
    clients.matchAll({
      type: 'window',
      includeUncontrolled: true
    }).then((windowClients) => {
      for (const client of windowClients) {
        if ('focus' in client) {
          return client.focus()
        }
      }

      return clients.openWindow(url)
    })
  )
})
