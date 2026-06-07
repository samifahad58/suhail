export default function SettingsTab({ settingsByCategory, setEditingSetting, setShowCreateModal }) {
  return (
    <div className="mt-8">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-lg font-medium text-gray-900">System Configuration</h2>
        <button
          onClick={() => setShowCreateModal(true)}
          className="inline-flex items-center justify-center rounded-md border border-transparent bg-indigo-600 px-3 py-2 text-sm font-medium text-white shadow-sm hover:bg-indigo-700"
        >
          Add Setting
        </button>
      </div>

      <div className="space-y-6">
        {Object.entries(settingsByCategory).map(([category, categorySettings]) => (
          <div key={category} className="bg-white shadow sm:rounded-lg">
            <div className="px-4 py-5 sm:px-6">
              <h3 className="text-lg font-medium text-gray-900 capitalize">{category}</h3>
              <p className="mt-1 text-sm text-gray-500">{categorySettings.length} settings</p>
            </div>
            <div className="border-t border-gray-200">
              <dl>
                {categorySettings.map((setting) => (
                  <div
                    key={setting.id}
                    className="bg-gray-50 px-4 py-5 sm:grid sm:grid-cols-3 sm:gap-4 sm:px-6 hover:bg-gray-100"
                  >
                    <dt className="text-sm font-medium text-gray-500">{setting.key}</dt>
                    <dd className="mt-1 text-sm text-gray-900 sm:col-span-2 sm:mt-0">
                      <div className="flex items-center justify-between">
                        <div>
                          <div className="font-medium">{setting.value}</div>
                          <div className="text-gray-500 text-xs mt-1">{setting.description}</div>
                          <div className="flex items-center mt-2 space-x-2">
                            <span className="inline-flex items-center rounded-full bg-blue-100 px-2.5 py-0.5 text-xs font-medium text-blue-800">
                              {setting.data_type}
                            </span>
                            {setting.is_public && (
                              <span className="inline-flex items-center rounded-full bg-green-100 px-2.5 py-0.5 text-xs font-medium text-green-800">
                                Public
                              </span>
                            )}
                          </div>
                        </div>
                        <button
                          onClick={() => setEditingSetting(setting)}
                          className="text-indigo-600 hover:text-indigo-900 text-sm"
                        >
                          Edit
                        </button>
                      </div>
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
