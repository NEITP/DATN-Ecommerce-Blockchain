import React from 'react';
import ReactDatePicker from 'react-datepicker';
import 'react-datepicker/dist/react-datepicker.css';
import moment from 'moment';
import './DatePicker.scss';

function parseDateValue(value) {
    if (!value) return null;
    if (value instanceof Date && !Number.isNaN(value.getTime())) {
        return value;
    }
    if (typeof value === 'number' && !Number.isNaN(value)) {
        const d = new Date(value);
        return Number.isNaN(d.getTime()) ? null : d;
    }
    if (typeof value === 'string') {
        const parsed = moment(value, ['DD/MM/YYYY', 'YYYY-MM-DD', moment.ISO_8601], true);
        if (parsed.isValid()) return parsed.toDate();
        const fallback = new Date(value);
        return Number.isNaN(fallback.getTime()) ? null : fallback;
    }
    return null;
}

const DatePicker = ({ value, onChange, minDate, className = 'form-control', placeholder = 'dd/mm/yyyy', ...rest }) => {
    const selectedDate = parseDateValue(value);
    const parsedMinDate = parseDateValue(minDate);

    const handleDateChange = (date) => {
        if (!onChange) return;
        // Preserve legacy array contract `[date]` expected by Adduser, Information, DetailUserPage, AddVoucher
        onChange([date]);
    };

    return (
        <ReactDatePicker
            selected={selectedDate}
            onChange={handleDateChange}
            minDate={parsedMinDate || undefined}
            dateFormat="dd/MM/yyyy"
            placeholderText={placeholder}
            className={className}
            wrapperClassName="w-100"
            showMonthDropdown
            showYearDropdown
            dropdownMode="select"
            {...rest}
        />
    );
};

export default DatePicker;
