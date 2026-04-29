// Spinner component
function Spinner() {
  return (
    <div className="flex justify-start">
      <div className="bg-white border border-gray-200 rounded-2xl rounded-bl-sm shadow-sm px-4 py-3">
        <div className="w-5 h-5 rounded-full border-2 border-gray-200 border-t-teal-600 animate-spin" />
      </div>
    </div>
  );
}

export default Spinner